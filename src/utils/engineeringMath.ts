import {
  DemandCategory,
  PlantAssumptions,
  PlantResults,
  PumpAssumptions,
  PumpResults,
  PipeAssumptions,
  PipeResults,
  PresetStandard,
  PopulationAssumptions,
  PopulationForecastResults,
  PopulationMethodId,
  CensusIntervalRow,
  MethodForecastResult,
  HospitalShiftConfig,
  HospitalShiftResults,
  ServiceStationAssumptions,
  ServiceStationResults,
  ExistingSupplyAssumptions,
  ExistingConditionResults,
  RawWaterQualityParams,
  TreatmentAnalysisResults,
  DisinfectionConfig,
  DisinfectionResults,
  TariffAssumptions,
  TariffResults,
  GroundwaterAssumptions,
  GroundwaterResults,
  WaterQualityEvaluationRow,
  TreatmentProcessUnit
} from '../types/engineering';

export const DEFAULT_CATEGORIES: DemandCategory[] = [
  { id: 'residential', name: 'Residential Plots & Houses (Phases 1–7)', unit: 'CAPITA', defaultRate: 200, qty: 194500, rate: 200, icon: 'Home', color: '#0284c7' },
  { id: 'highrises', name: 'High-Rise Flats & Hostels (Phases 5–7)', unit: 'CAPITA', defaultRate: 180, qty: 18000, rate: 180, icon: 'Building2', color: '#0369a1' },
  { id: 'offices', name: 'PDA & Govt Offices (Phase 5 Admin Zone)', unit: 'STAFF', defaultRate: 65, qty: 8500, rate: 65, icon: 'Briefcase', color: '#64748b' },
  { id: 'commercial', name: 'Commercial Markaz & Plazas (Excl. Service Stations)', unit: 'PERSONS', defaultRate: 100, qty: 28000, rate: 100, icon: 'Store', color: '#0d9488' },
  { id: 'education', name: 'Universities & Schools (KMU, CUSIT, INU, PMS)', unit: 'PUPILS', defaultRate: 60, qty: 42000, rate: 60, icon: 'GraduationCap', color: '#0ea5e9' },
  { id: 'hospitals', name: 'Hospitals (HMC, NWGH, RMI, IKD — 9–5 + After-Hours)', unit: 'BEDS', defaultRate: 350.6, qty: 2850, rate: 350.6, icon: 'Building', color: '#38bdf8' },
  { id: 'mosques', name: 'Zarghuni & Sector Jamia Mosques', unit: 'PERSONS', defaultRate: 40, qty: 45000, rate: 40, icon: 'Landmark', color: '#0f766e' },
  { id: 'parks', name: 'Parks & Green Belts (Shalman & Tatara)', unit: 'HA', defaultRate: 25000, qty: 48, rate: 25000, icon: 'Trees', color: '#6366f1' },
  { id: 'industrial', name: 'Hayatabad Industrial Estate (HIE · 351 Ha)', unit: 'HA', defaultRate: 12000, qty: 351, rate: 12000, icon: 'Factory', color: '#14b8a6' }
];

export const PRESET_STANDARDS: PresetStandard[] = [
  {
    id: 'hayatabad_survey_2026',
    name: 'Hayatabad Peshawar Survey Baseline (2026)',
    description: 'Overall PDA field survey across Phases 1–7, HMC/NWGH medical cluster, KMU/CUSIT campuses, and Hayatabad Industrial Estate',
    authority: 'Peshawar Development Authority (PDA) · Water & Sanitation Wing',
    rates: {
      residential: 200,
      highrises: 180,
      offices: 65,
      commercial: 100,
      education: 60,
      hospitals: 300,
      mosques: 40,
      parks: 25000,
      industrial: 12000
    }
  },
  {
    id: 'hayatabad_phase1_5_rehab',
    name: 'Hayatabad Phases 1–5 High-Demand Criterion',
    description: 'Established residential & institutional zones (UC-55 & Phase 5) calibrated for summer peak demand & garden irrigation',
    authority: 'PDA / WSSP Hayatabad Distribution Rehabilitation Study',
    rates: {
      residential: 225,
      highrises: 200,
      offices: 75,
      commercial: 120,
      education: 75,
      hospitals: 350,
      mosques: 45,
      parks: 30000,
      industrial: 14000
    }
  },
  {
    id: 'hayatabad_conservation_2050',
    name: 'Hayatabad 2050 Metered Conservation Target',
    description: 'Aquifer-protection & smart tube-well metered allocation for Phases 6–7 expansion and 2050 master plan horizon',
    authority: 'PDA Master Plan · Groundwater Conservation Benchmark',
    rates: {
      residential: 175,
      highrises: 160,
      offices: 55,
      commercial: 85,
      education: 50,
      hospitals: 280,
      mosques: 35,
      parks: 18000,
      industrial: 10000
    }
  }
];

export const STANDARD_PIPE_DIAMETERS = [
  50, 75, 90, 110, 160, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000, 1100, 1200
];

export const PIPE_MATERIAL_C_VALUES = [
  { name: 'PVC / HDPE (New Smooth)', c: 150 },
  { name: 'Ductile Iron (Cement Mortar Lined)', c: 130 },
  { name: 'Steel (Welded & Smooth)', c: 120 },
  { name: 'Cast Iron (Old / Moderate Age)', c: 100 },
  { name: 'Concrete Pipe', c: 110 }
];

// Calculation Functions
export function calculateDemandTotals(
  categories: DemandCategory[],
  lossPercent: number,
  extraServiceStationLiters = 0
) {
  let baseLiters = 0;
  const detailedCategories = categories.map(cat => {
    const subtotal = (cat.qty || 0) * (cat.rate || 0);
    baseLiters += subtotal;
    return {
      ...cat,
      subtotalLiters: subtotal,
      subtotalM3: subtotal / 1000
    };
  });

  const combinedBaseLiters = baseLiters + Math.max(0, extraServiceStationLiters);
  const lossLiters = combinedBaseLiters * (lossPercent / 100);
  const totalDailyLiters = combinedBaseLiters + lossLiters;
  const totalDailyM3 = totalDailyLiters / 1000;
  const totalDailyMGD = totalDailyM3 * 0.000264172; // US MGD

  return {
    categories: detailedCategories,
    baseLiters: combinedBaseLiters,
    lossLiters,
    totalDailyLiters,
    totalDailyM3,
    totalDailyMGD
  };
}

export function calculatePlant(totalDailyM3: number, assumptions: PlantAssumptions): PlantResults {
  const hours = Math.max(0.1, assumptions.operatingHours || 10);
  const allowance = Math.max(0, assumptions.allowancePercent || 0);
  const recovery = Math.max(1, assumptions.recoveryPercent || 95);

  const netProdM3h = totalDailyM3 / hours;
  const designCapM3h = netProdM3h * (1 + (allowance / 100));
  const rawIntakeM3h = designCapM3h / (recovery / 100);
  const dailyProdM3d = designCapM3h * hours;

  return {
    netProdM3h,
    designCapM3h,
    rawIntakeM3h,
    dailyProdM3d
  };
}

export function calculatePump(totalDailyM3: number, assumptions: PumpAssumptions): PumpResults {
  const hours = Math.max(0.1, assumptions.pumpHours || 16);
  const allowance = Math.max(0, assumptions.flowAllowancePercent || 0);
  const tdh = Math.max(0.1, assumptions.tdh || 30);
  const eff = Math.min(100, Math.max(1, assumptions.efficiencyPercent || 70));

  const designFlowM3h = (totalDailyM3 / hours) * (1 + (allowance / 100));
  const flowLs = (designFlowM3h * 1000) / 3600;
  const flowM3s = designFlowM3h / 3600;

  // Hydraulic Shaft Power (kW) = (rho * g * Q * TDH) / (eff/100) / 1000
  // rho = 1000 kg/m^3, g = 9.81 m/s^2
  const hydraulicPowerKw = (1000 * 9.81 * flowM3s * tdh) / (eff / 100) / 1000;
  const motorRatingKw = hydraulicPowerKw * 1.15; // 15% safety factor
  const motorRatingHp = motorRatingKw * 1.34102;

  return {
    designFlowM3h,
    flowLs,
    flowM3s,
    tdh,
    hydraulicPowerKw,
    motorRatingKw,
    motorRatingHp
  };
}

export function calculatePipe(totalDailyM3: number, assumptions: PipeAssumptions): PipeResults {
  let flowM3s = 0;
  const peakFactor = assumptions.peakFactor || 1.8;

  if (assumptions.flowBasis === 'custom') {
    flowM3s = (assumptions.customFlowLs || 155.53) / 1000;
  } else if (assumptions.flowBasis === 'peak') {
    flowM3s = (totalDailyM3 * peakFactor) / 86400;
  } else {
    // average daily
    flowM3s = totalDailyM3 / 86400;
  }

  const flowLs = flowM3s * 1000;
  const targetV = Math.max(0.05, assumptions.targetVelocity || 1.0);
  const selectedDiameterMm = Math.max(1, assumptions.selectedDiameterMm || 200);
  const selectedDiameterM = selectedDiameterMm / 1000;
  const lengthM = Math.max(1, assumptions.pipeLengthM || 1000);
  const c = Math.max(10, assumptions.hazenWilliamsC || 130);

  // Required Diameter: D = sqrt( (4 * Q) / (pi * v) )
  const reqDiaM = Math.sqrt((4 * flowM3s) / (Math.PI * targetV));
  const reqDiameterMm = reqDiaM * 1000;

  // Actual Velocity: v = Q / Area
  const areaM2 = (Math.PI * Math.pow(selectedDiameterM, 2)) / 4;
  const actualVelocity = flowM3s / areaM2;

  // Hazen-Williams Head Loss (hf in meters):
  // hf = 10.67 * L * (Q^1.852) / (C^1.852 * D^4.87)
  const headLossM = (10.67 * lengthM * Math.pow(flowM3s, 1.852)) / (Math.pow(c, 1.852) * Math.pow(selectedDiameterM, 4.87));
  const headLossBar = headLossM * 0.0980665;
  const hydraulicGradient = (headLossM / lengthM) * 1000; // m per 1000m (m/km)

  let status: 'optimal' | 'warning-high' | 'warning-low' = 'optimal';
  let warningMessage: string | undefined;

  if (actualVelocity > 2.0) {
    status = 'warning-high';
    warningMessage = `High Velocity Alert (${actualVelocity.toFixed(2)} m/s): Pipe diameter ${selectedDiameterMm}mm is undersized. Recommended size is at least ${Math.ceil(reqDiameterMm)}mm to prevent excessive friction loss (>2.0 m/s) and water hammer shock.`;
  } else if (actualVelocity < 0.6 && flowM3s > 0) {
    status = 'warning-low';
    warningMessage = `Low Velocity Warning (${actualVelocity.toFixed(2)} m/s): Flow velocity is below the self-cleansing threshold (0.6 m/s), which can lead to sediment deposition and biofilm accumulation.`;
  }

  return {
    designFlowM3s: flowM3s,
    flowLs,
    reqDiameterMm,
    selectedDiameterMm,
    actualVelocity,
    headLossM,
    headLossBar,
    hydraulicGradient,
    status,
    warningMessage
  };
}

export interface PopulationPresetDataset {
  id: string;
  name: string;
  subtitle: string;
  source: string;
  assumptions: PopulationAssumptions;
}

export const POPULATION_PRESETS: PopulationPresetDataset[] = [
  {
    id: 'hayatabad_overall_survey',
    name: 'Hayatabad Peshawar Overall Survey (Phases 1–7)',
    subtitle: 'UC-55 Hayatabad-I + UC-56 Hayatabad-II · 1981–2026 Survey → 2050',
    source: 'PDA Master Plan, PBS Census (UC-55/56) & 2026 Field Survey',
    assumptions: {
      presetId: 'hayatabad_overall_survey',
      cityName: 'Hayatabad, Peshawar (Phases 1–7)',
      cityProfile: 'medium',
      censusRecords: [
        { id: 'hy_1981', year: 1981, population: 12500 },
        { id: 'hy_1990', year: 1990, population: 42000 },
        { id: 'hy_1998', year: 1998, population: 85400 },
        { id: 'hy_2005', year: 2005, population: 118500 },
        { id: 'hy_2017', year: 2017, population: 159129 },
        { id: 'hy_2023', year: 2023, population: 192800 },
        { id: 'hy_2026', year: 2026, population: 212500 }
      ],
      targetYear: 2050,
      intermediateYear: 2035,
      selectedMethod: 'incremental',
      geometricBasis: 'cagr',
      manualAnnualRatePercent: 3.15,
      exponentialKg: 0.031,
      saturationPopulation: 450000,
      perCapitaDemandLpcd: 200,
      applyWcGrowth: false,
      wcGrowthRatioPercent: 10,
      fireDurationHours: 10,
      normalizeUnevenYears: true
    }
  },
  {
    id: 'hayatabad_uc55_phase1_4',
    name: 'Hayatabad-I (UC-55 · Phases 1–4)',
    subtitle: 'Established core phases (98,048 in 2017 → 121,000 in 2026)',
    source: 'PBS UC-55 Record & PDA Phases 1–4 Survey',
    assumptions: {
      presetId: 'hayatabad_uc55_phase1_4',
      cityName: 'Hayatabad-I (UC-55, Phases 1–4)',
      cityProfile: 'old_stable',
      censusRecords: [
        { id: 'hy1_1981', year: 1981, population: 12500 },
        { id: 'hy1_1990', year: 1990, population: 34000 },
        { id: 'hy1_1998', year: 1998, population: 58200 },
        { id: 'hy1_2005', year: 2005, population: 78000 },
        { id: 'hy1_2017', year: 2017, population: 98048 },
        { id: 'hy1_2023', year: 2023, population: 112400 },
        { id: 'hy1_2026', year: 2026, population: 121000 }
      ],
      targetYear: 2050,
      intermediateYear: 2035,
      selectedMethod: 'arithmetic',
      geometricBasis: 'cagr',
      manualAnnualRatePercent: 2.35,
      exponentialKg: 0.023,
      saturationPopulation: 185000,
      perCapitaDemandLpcd: 200,
      applyWcGrowth: false,
      wcGrowthRatioPercent: 10,
      fireDurationHours: 10,
      normalizeUnevenYears: true
    }
  },
  {
    id: 'hayatabad_uc56_phase5_7',
    name: 'Hayatabad-II (UC-56 · Phases 5–7)',
    subtitle: 'Expanding western sectors (61,081 in 2017 → 91,500 in 2026)',
    source: 'PBS UC-56 Record & PDA Phases 5–7 Survey',
    assumptions: {
      presetId: 'hayatabad_uc56_phase5_7',
      cityName: 'Hayatabad-II (UC-56, Phases 5–7)',
      cityProfile: 'young_fast',
      censusRecords: [
        { id: 'hy2_1998', year: 1998, population: 27200 },
        { id: 'hy2_2005', year: 2005, population: 40500 },
        { id: 'hy2_2017', year: 2017, population: 61081 },
        { id: 'hy2_2023', year: 2023, population: 80400 },
        { id: 'hy2_2026', year: 2026, population: 91500 }
      ],
      targetYear: 2050,
      intermediateYear: 2035,
      selectedMethod: 'geometric',
      geometricBasis: 'cagr',
      manualAnnualRatePercent: 4.1,
      exponentialKg: 0.04,
      saturationPopulation: 265000,
      perCapitaDemandLpcd: 200,
      applyWcGrowth: true,
      wcGrowthRatioPercent: 10,
      fireDurationHours: 10,
      normalizeUnevenYears: true
    }
  }
];

export const DEFAULT_POPULATION_ASSUMPTIONS: PopulationAssumptions =
  POPULATION_PRESETS[0].assumptions;

function computeDemandMetrics(
  population: number,
  perCapitaLpcd: number,
  fireDurationHours: number
) {
  const safePop = Math.max(0, population);
  const avgDemandLitersDay = safePop * Math.max(0, perCapitaLpcd);
  const avgDemandM3d = avgDemandLitersDay / 1000;
  const avgDemandMld = avgDemandLitersDay / 1_000_000;
  const avgDemandM3s = avgDemandM3d / 86400;

  // Standard municipal peak demand factors
  const maxMonthlyM3d = 1.4 * avgDemandM3d;
  const maxDailyM3d = 1.8 * avgDemandM3d;
  const maxDailyM3s = maxDailyM3d / 86400;
  const maxHourlyM3d = 2.7 * avgDemandM3d;

  // Fire demand (Kuichling formula): Q_fire = 3.86 * sqrt(P_k) * (1 - 0.01 * sqrt(P_k)) m3/min
  const popThousands = safePop / 1000;
  const sqrtPk = Math.sqrt(popThousands);
  const rawFireM3Min = 3.86 * sqrtPk * (1 - 0.01 * sqrtPk);
  const fireDemandM3Min = Math.max(0, rawFireM3Min);
  const clampedHours = Math.min(24, Math.max(1, fireDurationHours || 10));
  const fireDemandM3d = fireDemandM3Min * 60 * clampedHours;
  const fireDemandM3s = fireDemandM3d / 86400;
  const firePlusMaxDailyM3s = maxDailyM3s + fireDemandM3s;

  return {
    avgDemandLitersDay,
    avgDemandM3d,
    avgDemandMld,
    avgDemandM3s,
    maxMonthlyM3d,
    maxDailyM3d,
    maxDailyM3s,
    maxHourlyM3d,
    fireDemandM3Min,
    fireDemandM3d,
    fireDemandM3s,
    firePlusMaxDailyM3s
  };
}

export function calculatePopulationForecast(
  assumptions: PopulationAssumptions
): PopulationForecastResults {
  const sorted = [...(assumptions.censusRecords || [])]
    .filter(r => Number.isFinite(r.year) && Number.isFinite(r.population) && r.population > 0)
    .sort((a, b) => a.year - b.year);

  const safeRecords =
    sorted.length >= 2
      ? sorted
      : [
          { id: 'fallback1', year: 2010, population: 80000 },
          { id: 'fallback2', year: 2020, population: 100000 }
        ];

  const first = safeRecords[0];
  const last = safeRecords[safeRecords.length - 1];
  const baseYear = last.year;
  const basePopulation = last.population;
  const targetYear = Math.max(baseYear + 1, assumptions.targetYear || baseYear + 30);
  const intermediateYear = Math.min(
    targetYear,
    Math.max(baseYear + 1, assumptions.intermediateYear || Math.round((baseYear + targetYear) / 2))
  );

  // Check if census intervals are uniform (e.g. all 10 years)
  const intervals: number[] = [];
  for (let i = 1; i < safeRecords.length; i++) {
    intervals.push(Math.max(1, safeRecords[i].year - safeRecords[i - 1].year));
  }
  const firstInterval = intervals[0] || 10;
  const isUniform = intervals.every(d => d === firstInterval);
  const isUnevenIntervals = !isUniform;

  // Use per-year basis if intervals are uneven OR user explicitly requested annual normalization,
  // OR if uniform interval is not 10 years.
  const useAnnualBasis =
    assumptions.normalizeUnevenYears || isUnevenIntervals || firstInterval !== 10;
  const periodUnit: 'years' | 'decades' = useAnnualBasis ? 'years' : 'decades';
  const periodLengthYears = useAnnualBasis ? 1 : 10;
  const totalSpanYears = Math.max(1, last.year - first.year);
  const avgIntervalYears =
    intervals.reduce((acc, v) => acc + v, 0) / Math.max(1, intervals.length);

  // Build interval rows
  const rows: CensusIntervalRow[] = [];
  const xPerPeriodList: number[] = [];
  const yPerPeriodList: number[] = [];
  const periodGrowthRates: number[] = [];
  const annualGrowthRates: number[] = [];

  for (let i = 0; i < safeRecords.length; i++) {
    const rec = safeRecords[i];
    if (i === 0) {
      rows.push({
        id: rec.id,
        year: rec.year,
        population: rec.population,
        deltaYears: null,
        increaseTotal: null,
        increasePerPeriod: null,
        incrementalIncrease: null,
        growthRateDecimal: null,
        annualGrowthRateDecimal: null
      });
      continue;
    }

    const prev = safeRecords[i - 1];
    const dt = Math.max(1, rec.year - prev.year);
    const incTotal = rec.population - prev.population;
    const incPerPeriod = useAnnualBasis ? incTotal / dt : incTotal;
    xPerPeriodList.push(incPerPeriod);

    let incOfInc: number | null = null;
    if (i >= 2) {
      const prevIncPerPeriod = xPerPeriodList[xPerPeriodList.length - 2];
      if (useAnnualBasis) {
        const prevDt = Math.max(1, prev.year - safeRecords[i - 2].year);
        const spanMid = (dt + prevDt) / 2;
        incOfInc = (incPerPeriod - prevIncPerPeriod) / spanMid;
      } else {
        incOfInc = incPerPeriod - prevIncPerPeriod;
      }
      yPerPeriodList.push(incOfInc);
    }

    const rawPeriodRate = incTotal / prev.population;
    const annualRate = Math.pow(rec.population / prev.population, 1 / dt) - 1;
    periodGrowthRates.push(useAnnualBasis ? annualRate : rawPeriodRate);
    annualGrowthRates.push(annualRate);

    rows.push({
      id: rec.id,
      year: rec.year,
      population: rec.population,
      deltaYears: dt,
      increaseTotal: incTotal,
      increasePerPeriod: incPerPeriod,
      incrementalIncrease: incOfInc,
      growthRateDecimal: rawPeriodRate,
      annualGrowthRateDecimal: annualRate
    });
  }

  // Core statistics
  const avgIncreaseX = useAnnualBasis
    ? (last.population - first.population) / totalSpanYears
    : xPerPeriodList.reduce((a, b) => a + b, 0) / Math.max(1, xPerPeriodList.length);

  const avgIncrementalY =
    yPerPeriodList.length > 0
      ? yPerPeriodList.reduce((a, b) => a + b, 0) / yPerPeriodList.length
      : 0;

  // Effective Geometric Growth Rate per period (years or decades)
  const totalPeriodsInHistory = totalSpanYears / periodLengthYears;
  const cagrPeriodRate =
    Math.pow(last.population / first.population, 1 / Math.max(0.1, totalPeriodsInHistory)) - 1;

  const positiveRates = periodGrowthRates.filter(r => r > 0);
  const geomeanPeriodRate =
    positiveRates.length > 0
      ? Math.pow(
          positiveRates.reduce((acc, r) => acc * r, 1),
          1 / positiveRates.length
        )
      : cagrPeriodRate;

  const arithmeanPeriodRate =
    periodGrowthRates.reduce((a, b) => a + b, 0) / Math.max(1, periodGrowthRates.length);

  let effectiveGeometricPeriodRate = cagrPeriodRate;
  if (assumptions.geometricBasis === 'geomean') {
    effectiveGeometricPeriodRate = geomeanPeriodRate;
  } else if (assumptions.geometricBasis === 'arithmean') {
    effectiveGeometricPeriodRate = arithmeanPeriodRate;
  } else if (assumptions.geometricBasis === 'manual') {
    const manualAnnual = (assumptions.manualAnnualRatePercent || 0) / 100;
    effectiveGeometricPeriodRate = useAnnualBasis
      ? manualAnnual
      : Math.pow(1 + manualAnnual, 10) - 1;
  }

  const effectiveAnnualRatePercent =
    (Math.pow(1 + effectiveGeometricPeriodRate, 1 / periodLengthYears) - 1) * 100;

  // Decreasing rate of growth: average drop in growth rate per period
  const rateDrops: number[] = [];
  for (let i = 1; i < periodGrowthRates.length; i++) {
    rateDrops.push(periodGrowthRates[i - 1] - periodGrowthRates[i]);
  }
  const rawAvgDrop =
    rateDrops.length > 0
      ? rateDrops.reduce((a, b) => a + b, 0) / rateDrops.length
      : 0;
  // If growth rate has been rising historically, keep a gentle positive damping floor or 0 drop
  const avgRateDecreaseD = rawAvgDrop;
  const lastObservedPeriodRate =
    periodGrowthRates[periodGrowthRates.length - 1] ?? effectiveGeometricPeriodRate;

  // Logistic curve parameters: P(t) = Ps / (1 + m * exp(-k * t)), t in years from first census
  let logisticPs = Math.max(basePopulation * 1.15, assumptions.saturationPopulation || basePopulation * 2.5);
  let logisticAutoFitted = false;
  let logisticNote = `Using specified saturation limit Ps = ${Math.round(logisticPs).toLocaleString()}`;

  if (safeRecords.length >= 3 && !isUnevenIntervals) {
    // Try 3 equally spaced points: first, middle, last (if indices align)
    const p0 = safeRecords[0].population;
    const midIdx = Math.floor((safeRecords.length - 1) / 2);
    const p1 = safeRecords[midIdx].population;
    const p2 = safeRecords[safeRecords.length - 1].population;
    const dt1 = safeRecords[midIdx].year - safeRecords[0].year;
    const dt2 = safeRecords[safeRecords.length - 1].year - safeRecords[midIdx].year;

    if (dt1 === dt2 && p0 * p2 < p1 * p1) {
      const denom = p0 * p2 - p1 * p1;
      const num = 2 * p0 * p1 * p2 - p1 * p1 * (p0 + p2);
      const fittedPs = num / denom;
      if (Number.isFinite(fittedPs) && fittedPs > p2 * 1.05) {
        // Only override if user hasn't set an unrealistic or custom Ps; use auto-fitted when equal-spaced
        logisticPs = assumptions.saturationPopulation > p2 * 1.05 ? assumptions.saturationPopulation : fittedPs;
        if (Math.abs(logisticPs - fittedPs) < 1) {
          logisticAutoFitted = true;
          logisticNote = `3-point equally spaced logistic fit (Ps = ${Math.round(logisticPs).toLocaleString()})`;
        }
      }
    }
  }

  const logisticM = Math.max(0.01, (logisticPs - first.population) / first.population);
  const ratioLast = Math.max(0.0001, (logisticPs / last.population - 1) / logisticM);
  const logisticK = Math.max(0.001, -Math.log(ratioLast) / totalSpanYears);

  // Horizon
  const horizonYears = targetYear - baseYear;
  const horizonPeriods = horizonYears / periodLengthYears;

  // Future water consumption per capita escalation
  const baseLpcd = Math.max(10, assumptions.perCapitaDemandLpcd || 200);
  const wcRatio = (assumptions.wcGrowthRatioPercent || 10) / 100;
  const futurePerCapitaLpcd = assumptions.applyWcGrowth
    ? baseLpcd * Math.pow(1 + (wcRatio * Math.max(0, effectiveAnnualRatePercent)) / 100, horizonYears)
    : baseLpcd;

  // Helper to evaluate each method at any target year y >= baseYear
  const evalAtYear = (method: PopulationMethodId, yr: number): number => {
    const dtYears = Math.max(0, yr - baseYear);
    const n = dtYears / periodLengthYears;

    switch (method) {
      case 'arithmetic':
        return Math.max(0, basePopulation + n * avgIncreaseX);
      case 'geometric':
        return Math.max(0, basePopulation * Math.pow(1 + effectiveGeometricPeriodRate, n));
      case 'incremental':
        return Math.max(
          0,
          basePopulation + n * avgIncreaseX + ((n * (n + 1)) / 2) * avgIncrementalY
        );
      case 'decreasing': {
        // Step period by period; for fractional last step, interpolate linearly
        const wholeSteps = Math.floor(n);
        const frac = n - wholeSteps;
        let pop = basePopulation;
        const effectiveDrop = Math.max(0, avgRateDecreaseD);
        for (let k = 1; k <= wholeSteps; k++) {
          const rk = Math.max(0.002, lastObservedPeriodRate - k * effectiveDrop);
          pop = pop * (1 + rk);
        }
        if (frac > 0) {
          const nextRk = Math.max(0.002, lastObservedPeriodRate - (wholeSteps + 1) * effectiveDrop);
          pop = pop * Math.pow(1 + nextRk, frac);
        }
        return Math.max(0, pop);
      }
      case 'logistic': {
        const tFromFirst = yr - first.year;
        return Math.max(0, logisticPs / (1 + logisticM * Math.exp(-logisticK * tFromFirst)));
      }
      case 'exponential': {
        const kg = assumptions.exponentialKg || 0.036;
        return Math.max(0, basePopulation * Math.exp(kg * dtYears));
      }
    }
  };

  // Build timeline years (census years + intermediate projections up to targetYear)
  const futureYears: number[] = [];
  const step = horizonYears <= 15 ? 5 : 10;
  for (let y = baseYear + step; y < targetYear; y += step) {
    futureYears.push(y);
  }
  if (!futureYears.includes(intermediateYear) && intermediateYear > baseYear && intermediateYear < targetYear) {
    futureYears.push(intermediateYear);
  }
  futureYears.push(targetYear);
  futureYears.sort((a, b) => a - b);

  const methodMeta: Record<
    PopulationMethodId,
    { label: string; shortLabel: string; formula: string; substitutedFormula: string; bestFor: string }
  > = {
    arithmetic: {
      label: 'Arithmetic Increase Method',
      shortLabel: 'Arithmetic',
      formula: 'Pₙ = P₀ + n · x̄',
      substitutedFormula: `${Math.round(basePopulation).toLocaleString()} + ${horizonPeriods.toFixed(useAnnualBasis ? 0 : 1)} × ${Math.round(avgIncreaseX).toLocaleString()}`,
      bestFor: 'Built-up Hayatabad Phases 1–4 sectors with steady residential plot infilling (lowest bound)'
    },
    geometric: {
      label: 'Geometric Increase Method',
      shortLabel: 'Geometric',
      formula: 'Pₙ = P₀ · (1 + r)ⁿ',
      substitutedFormula: `${Math.round(basePopulation).toLocaleString()} × (1 + ${(effectiveGeometricPeriodRate * 100).toFixed(2)}%)^${horizonPeriods.toFixed(useAnnualBasis ? 0 : 1)}`,
      bestFor: 'Fast-expanding western Hayatabad Phases 6–7 & new high-rise corridors (upper compound bound)'
    },
    incremental: {
      label: 'Incremental Increase Method',
      shortLabel: 'Incremental',
      formula: 'Pₙ = P₀ + n·x̄ + ½n(n+1)·ȳ',
      substitutedFormula: `${Math.round(basePopulation).toLocaleString()} + ${horizonPeriods.toFixed(useAnnualBasis ? 0 : 1)}(${Math.round(avgIncreaseX).toLocaleString()}) + ½n(n+1)(${Math.round(avgIncrementalY).toLocaleString()})`,
      bestFor: 'Overall Hayatabad Township (Phases 1–7) balancing mature core & active Phase 6–7 growth'
    },
    decreasing: {
      label: 'Decreasing Rate of Growth',
      shortLabel: 'Decreasing Rate',
      formula: 'Pₖ = Pₖ₋₁ · (1 + rₗₐₛₜ − k·d̄)',
      substitutedFormula: `r₀ = ${(lastObservedPeriodRate * 100).toFixed(2)}%, avg drop d̄ = ${(Math.max(0, avgRateDecreaseD) * 100).toFixed(2)}%/${periodUnit === 'years' ? 'yr' : 'dec'}`,
      bestFor: 'Maturing Hayatabad phases as plot occupancy approaches PDA master plan density'
    },
    logistic: {
      label: 'Logistic Curve (S-Curve)',
      shortLabel: 'Logistic',
      formula: 'P(t) = Pₛ / (1 + m · e^(−k·t))',
      substitutedFormula: `Pₛ = ${Math.round(logisticPs).toLocaleString()}, m = ${logisticM.toFixed(2)}, k = ${logisticK.toFixed(4)}/yr`,
      bestFor: 'Land-bounded Hayatabad (~3,300 acres / 22,500+ plots) constrained by PDA plot capacity'
    },
    exponential: {
      label: 'Continuous Exponential Growth',
      shortLabel: 'Exponential',
      formula: 'P_f = P₀ · e^(K_g · Δt)',
      substitutedFormula: `${Math.round(basePopulation).toLocaleString()} × e^(${(assumptions.exponentialKg || 0.036).toFixed(3)} × ${horizonYears})`,
      bestFor: 'Continuous-time upper sensitivity & coincident fire-flow trunk verification'
    }
  };

  const allMethodIds: PopulationMethodId[] = [
    'arithmetic',
    'geometric',
    'incremental',
    'decreasing',
    'logistic',
    'exponential'
  ];

  const methods = {} as Record<PopulationMethodId, MethodForecastResult>;

  for (const mId of allMethodIds) {
    const forecastedPopulation = Math.round(evalAtYear(mId, targetYear));
    const intermediatePopulation = Math.round(evalAtYear(mId, intermediateYear));

    const timeline = [
      ...safeRecords.map(r => ({ year: r.year, population: r.population })),
      ...futureYears.map(yr => ({ year: yr, population: Math.round(evalAtYear(mId, yr)) }))
    ];

    const demand = computeDemandMetrics(
      forecastedPopulation,
      futurePerCapitaLpcd,
      assumptions.fireDurationHours
    );

    methods[mId] = {
      method: mId,
      ...methodMeta[mId],
      forecastedPopulation,
      intermediatePopulation,
      timeline,
      ...demand
    };
  }

  // Recommendation engine based on city growth profile and design horizon
  let recommendedMethod: PopulationMethodId = 'incremental';
  let recommendationReason =
    'Hayatabad Township combines built-up Phases 1–4 with vertical densification and Phase 6–7 completion: Incremental Increase avoids under- or over-design.';

  if (assumptions.cityProfile === 'old_stable') {
    recommendedMethod = 'arithmetic';
    recommendationReason =
      'Established Phases 1–4 (UC-55) profile: arithmetic increase reflects steady plot infill and stable core occupancy.';
  } else if (assumptions.cityProfile === 'young_fast') {
    recommendedMethod = 'geometric';
    recommendationReason =
      'Fast-expanding Phases 5–7 (UC-56) profile: compound geometric growth captures rapid new construction and vertical housing.';
  } else if (assumptions.cityProfile === 'metro_saturated') {
    recommendedMethod = 'logistic';
    recommendationReason =
      'Land-constrained PDA plot boundary: logistic S-curve caps growth realistically near township saturation Ps.';
  } else if (horizonYears >= 25) {
    recommendedMethod = 'incremental';
    recommendationReason =
      'For 25+ year horizons in Hayatabad, Peshawar, Incremental Increase balances mature Phases 1–5 against active Phases 6–7 expansion.';
  }

  const selectedResult = methods[assumptions.selectedMethod] || methods.incremental;

  return {
    baseYear,
    basePopulation,
    firstYear: first.year,
    firstPopulation: first.population,
    targetYear,
    intermediateYear,
    horizonYears,
    horizonPeriods,
    periodUnit,
    avgIntervalYears,
    isUnevenIntervals,
    avgIncreaseX,
    avgIncrementalY,
    effectiveGeometricPeriodRate,
    effectiveAnnualRatePercent,
    avgRateDecreaseD,
    logisticParams: {
      ps: logisticPs,
      m: logisticM,
      k: logisticK,
      autoFitted: logisticAutoFitted,
      note: logisticNote
    },
    futurePerCapitaLpcd,
    rows,
    methods,
    recommendedMethod,
    recommendationReason,
    selectedResult
  };
}

export const DEFAULT_HOSPITAL_SHIFT_CONFIG: HospitalShiftConfig = {
  totalBeds: 2850,
  dayShiftHours: 8,
  dayOutpatientPerBedRate: 185,
  outpatientVisitsPerDay: 6500,
  outpatientRateLPerVisit: 20,
  nightShiftHours: 16,
  nightInpatientPerBedRate: 120,
  emergencyRetentionHours: 24
};

export function calculateHospitalShifts(config: HospitalShiftConfig): HospitalShiftResults {
  const beds = Math.max(0, config.totalBeds || 0);
  const dayHours = Math.max(1, config.dayShiftHours || 8);
  const nightHours = Math.max(1, config.nightShiftHours || 16);

  const dayShiftLiters =
    beds * Math.max(0, config.dayOutpatientPerBedRate || 0) +
    Math.max(0, config.outpatientVisitsPerDay || 0) *
      Math.max(0, config.outpatientRateLPerVisit || 0);
  const nightShiftLiters = beds * Math.max(0, config.nightInpatientPerBedRate || 0);

  const totalDailyLiters = dayShiftLiters + nightShiftLiters;
  const dayShiftM3 = dayShiftLiters / 1000;
  const nightShiftM3 = nightShiftLiters / 1000;
  const totalDailyM3 = totalDailyLiters / 1000;

  const dayPeakHourlyM3h = dayShiftM3 / dayHours;
  const nightHourlyM3h = nightShiftM3 / nightHours;
  const compositeRatePerBed = beds > 0 ? totalDailyLiters / beds : 0;

  const daySharePercent = totalDailyLiters > 0 ? (dayShiftLiters / totalDailyLiters) * 100 : 0;
  const nightSharePercent = totalDailyLiters > 0 ? (nightShiftLiters / totalDailyLiters) * 100 : 0;
  const peakToNightFlowRatio = nightHourlyM3h > 0 ? dayPeakHourlyM3h / nightHourlyM3h : 0;
  const recommendedRetentionTankM3 =
    totalDailyM3 * (Math.max(4, config.emergencyRetentionHours || 24) / 24);

  return {
    dayShiftLiters,
    dayShiftM3,
    dayPeakHourlyM3h,
    nightShiftLiters,
    nightShiftM3,
    nightHourlyM3h,
    totalDailyLiters,
    totalDailyM3,
    compositeRatePerBed,
    daySharePercent,
    nightSharePercent,
    peakToNightFlowRatio,
    recommendedRetentionTankM3
  };
}

export const DEFAULT_SERVICE_STATION_ASSUMPTIONS: ServiceStationAssumptions = {
  stationCount: 38,
  carsPerStationPerDay: 42,
  heavyVehiclesPerStationPerDay: 6,
  carWashLitersPerVehicle: 160,
  heavyWashLitersPerVehicle: 420,
  reclamationPercent: 45,
  operatingHoursPerDay: 12,
  storageAutonomyHours: 12,
  boosterHeadM: 38,
  pumpEfficiencyPercent: 68,
  includeInMunicipalDemand: true
};

export function calculateServiceStations(
  assumptions: ServiceStationAssumptions
): ServiceStationResults {
  const stations = Math.max(0, assumptions.stationCount || 0);
  const perStationLiters =
    Math.max(0, assumptions.carsPerStationPerDay || 0) *
      Math.max(0, assumptions.carWashLitersPerVehicle || 0) +
    Math.max(0, assumptions.heavyVehiclesPerStationPerDay || 0) *
      Math.max(0, assumptions.heavyWashLitersPerVehicle || 0);

  const grossWashLitersDay = stations * perStationLiters;
  const grossWashM3Day = grossWashLitersDay / 1000;

  const reclaimFrac = Math.min(85, Math.max(0, assumptions.reclamationPercent || 0)) / 100;
  const reclaimedLitersDay = grossWashLitersDay * reclaimFrac;
  const reclaimedM3Day = reclaimedLitersDay / 1000;

  const netFreshWaterLitersDay = grossWashLitersDay - reclaimedLitersDay;
  const netFreshWaterM3Day = netFreshWaterLitersDay / 1000;
  const perStationNetM3Day = stations > 0 ? netFreshWaterM3Day / stations : 0;

  const autonomyFrac = Math.max(2, assumptions.storageAutonomyHours || 12) / 24;
  const freshStorageM3 = netFreshWaterM3Day * autonomyFrac;
  const reclaimedSumpM3 = reclaimedM3Day * autonomyFrac;
  const dedicatedStorageM3 = freshStorageM3 + reclaimedSumpM3;

  const opHours = Math.max(1, assumptions.operatingHoursPerDay || 12);
  const highPressureFeedFlowM3h = grossWashM3Day / opHours;
  const freshMakeupFlowM3h = netFreshWaterM3Day / opHours;

  const eff = Math.min(95, Math.max(10, assumptions.pumpEfficiencyPercent || 68)) / 100;
  const head = Math.max(5, assumptions.boosterHeadM || 38);
  const flowM3s = highPressureFeedFlowM3h / 3600;
  const boosterHydraulicKw = (1000 * 9.81 * flowM3s * head) / eff / 1000;
  const boosterMotorKw = boosterHydraulicKw * 1.15;
  const boosterMotorHp = boosterMotorKw * 1.34102;

  const reqDiaMm =
    flowM3s > 0 ? Math.sqrt((4 * flowM3s) / (Math.PI * 1.4)) * 1000 : 50;
  const recommendedFeedPipeMm =
    STANDARD_PIPE_DIAMETERS.find(d => d >= reqDiaMm) ??
    STANDARD_PIPE_DIAMETERS[STANDARD_PIPE_DIAMETERS.length - 1];

  return {
    grossWashLitersDay,
    grossWashM3Day,
    reclaimedLitersDay,
    reclaimedM3Day,
    netFreshWaterLitersDay,
    netFreshWaterM3Day,
    perStationNetM3Day,
    dedicatedStorageM3,
    reclaimedSumpM3,
    freshStorageM3,
    highPressureFeedFlowM3h,
    freshMakeupFlowM3h,
    boosterHydraulicKw,
    boosterMotorKw,
    boosterMotorHp,
    recommendedFeedPipeMm
  };
}

export const DEFAULT_EXISTING_SUPPLY_ASSUMPTIONS: ExistingSupplyAssumptions = {
  activeTubewells: 76,
  standbyTubewells: 13,
  avgTubewellYieldM3h: 65.1,
  currentSupplyHours: 7.7,
  ohrCount: 16,
  ohrCapacityM3: 17000,
  residualPressureBar: 1.58,
  staticWaterTableM: 74,
  distributionZoneCode: 'DZ-ALL',
  supplyTierLabel: 'Township-Wide PDA Tube-Well Grid (Phases 1–7 + HIE)'
};

// Typical Hayatabad diurnal demand curve weights (sum = 24)
const HAYATABAD_HOURLY_DEMAND_FACTORS = [
  0.42, 0.36, 0.34, 0.36, 0.55, 0.92,
  1.38, 1.62, 1.58, 1.42, 1.24, 1.12,
  1.05, 0.98, 0.94, 0.96, 1.08, 1.26,
  1.45, 1.42, 1.25, 1.02, 0.78, 0.54
];

export function calculateExistingCondition(
  supply: ExistingSupplyAssumptions,
  currentDemandM3d: number
): ExistingConditionResults {
  const wells = Math.max(0, supply.activeTubewells || 0);
  const yieldM3h = Math.max(0, supply.avgTubewellYieldM3h || 0);
  const supplyHours = Math.min(24, Math.max(0, supply.currentSupplyHours || 0));

  const installedCapacityM3h = wells * yieldM3h;
  const currentSupplyM3d = installedCapacityM3h * supplyHours;

  const deficitM3d = currentDemandM3d - currentSupplyM3d;
  const deficitPercent =
    currentDemandM3d > 0 ? (deficitM3d / currentDemandM3d) * 100 : 0;
  const supplyCoveragePercent =
    currentDemandM3d > 0 ? Math.min(150, (currentSupplyM3d / currentDemandM3d) * 100) : 100;

  const avgHourlyDemand = currentDemandM3d / 24;
  const storageCoverageHours =
    avgHourlyDemand > 0 ? (supply.ohrCapacityM3 || 0) / avgHourlyDemand : 0;

  let status: ExistingConditionResults['status'] = 'balanced';
  if (deficitPercent <= -2) {
    status = 'surplus';
  } else if (deficitPercent <= 10) {
    status = 'balanced';
  } else if (deficitPercent <= 32) {
    status = 'moderate-deficit';
  } else {
    status = 'critical-deficit';
  }

  // Morning (05:00-10:00) + Evening (16:00-21:00) intermittent pumping window model
  const activeHoursSet = new Set<number>();
  const morningCount = Math.ceil(supplyHours * 0.55);
  const eveningCount = Math.max(0, Math.round(supplyHours) - morningCount);
  for (let i = 0; i < morningCount; i++) activeHoursSet.add((5 + i) % 24);
  for (let i = 0; i < eveningCount; i++) activeHoursSet.add((16 + i) % 24);

  const hourlyProfile = HAYATABAD_HOURLY_DEMAND_FACTORS.map((factor, hr) => {
    const demandM3h = avgHourlyDemand * factor;
    const isPumping = activeHoursSet.has(hr);
    const supplyM3h = isPumping ? installedCapacityM3h : 0;
    return {
      hourLabel: `${String(hr).padStart(2, '0')}:00`,
      supplyM3h: Number(supplyM3h.toFixed(1)),
      demandM3h: Number(demandM3h.toFixed(1))
    };
  });

  return {
    currentSupplyM3d,
    currentDemandM3d,
    deficitM3d,
    deficitPercent,
    supplyCoveragePercent,
    installedCapacityM3h,
    storageCoverageHours,
    status,
    hourlyProfile
  };
}

export const DEFAULT_RAW_WATER_QUALITY: RawWaterQualityParams = {
  turbidityNtu: 6.8,
  tdsMgL: 580,
  hardnessMgL: 345,
  ironMgL: 0.36,
  ph: 7.6,
  nitrateMgL: 24,
  fecalColiformCfu100ml: 3
};

export const DEFAULT_PLANT_ASSUMPTIONS: PlantAssumptions = {
  operatingHours: 12,
  allowancePercent: 10,
  recoveryPercent: 96,
  treatmentMode: 'optimized_design',
  rawWaterQuality: { ...DEFAULT_RAW_WATER_QUALITY }
};

export function calculateTreatmentAnalysis(
  assumptions: PlantAssumptions,
  plantResults: PlantResults
): TreatmentAnalysisResults {
  const q = assumptions.rawWaterQuality || DEFAULT_RAW_WATER_QUALITY;
  const designFlowM3h = Math.max(1, plantResults.designCapM3h || 100);
  const dailyM3d = Math.max(1, plantResults.dailyProdM3d || designFlowM3h * 12);

  const qualityRows: WaterQualityEvaluationRow[] = [
    {
      parameter: 'Turbidity',
      value: q.turbidityNtu,
      unit: 'NTU',
      whoLimitLabel: '≤ 5.0 NTU (WHO/PEPA)',
      compliant: q.turbidityNtu <= 5,
      severity: q.turbidityNtu > 5 ? 'unsafe' : q.turbidityNtu > 1.5 ? 'aesthetic-warning' : 'ok',
      note:
        q.turbidityNtu > 5
          ? 'Exceeds WHO/PEPA 5 NTU limit; shelters pathogens from chlorine disinfection.'
          : q.turbidityNtu > 1.5
            ? 'Within 5 NTU limit, but > 1 NTU triggers rapid sand polishing for optimal CT.'
            : 'Clear groundwater turbidity suitable for direct chlorination.'
    },
    {
      parameter: 'Total Dissolved Solids (TDS)',
      value: q.tdsMgL,
      unit: 'mg/L',
      whoLimitLabel: '≤ 1,000 mg/L (PEPA)',
      compliant: q.tdsMgL <= 1000,
      severity: q.tdsMgL > 1000 ? 'unsafe' : q.tdsMgL > 750 ? 'aesthetic-warning' : 'ok',
      note:
        q.tdsMgL > 1000
          ? 'Exceeds Pak-EPA 1,000 mg/L threshold; requires partial RO/blending.'
          : 'Acceptable mineral salinity within Peshawar limestone aquifer range.'
    },
    {
      parameter: 'Total Hardness (as CaCO₃)',
      value: q.hardnessMgL,
      unit: 'mg/L',
      whoLimitLabel: '≤ 500 mg/L (Soften > 250)',
      compliant: q.hardnessMgL <= 500,
      severity: q.hardnessMgL > 500 ? 'unsafe' : q.hardnessMgL > 250 ? 'aesthetic-warning' : 'ok',
      note:
        q.hardnessMgL > 500
          ? 'Severe karstic hardness exceeds PEPA 500 mg/L; causes heavy scaling.'
          : q.hardnessMgL > 250
            ? 'Hard Hayatabad limestone aquifer (> 250 mg/L); partial softening prevents boiler & heater scaling.'
            : 'Moderate hardness with low pipe scaling risk.'
    },
    {
      parameter: 'Total Iron (Fe)',
      value: q.ironMgL,
      unit: 'mg/L',
      whoLimitLabel: '≤ 0.30 mg/L (WHO/PEPA)',
      compliant: q.ironMgL <= 0.3,
      severity: q.ironMgL > 0.3 ? 'aesthetic-warning' : 'ok',
      note:
        q.ironMgL > 0.3
          ? 'Above 0.3 mg/L staining threshold; cascade aeration & oxidation recommended.'
          : 'Below staining threshold.'
    },
    {
      parameter: 'pH Level',
      value: q.ph,
      unit: 'pH',
      whoLimitLabel: '6.5 – 8.5 (WHO/PEPA)',
      compliant: q.ph >= 6.5 && q.ph <= 8.5,
      severity: q.ph < 6.5 || q.ph > 8.5 ? 'unsafe' : 'ok',
      note:
        q.ph < 6.5 || q.ph > 8.5
          ? 'Outside neutral potable band; reduces chlorine disinfection efficiency or corrodes mains.'
          : 'Balanced pH for effective HOCl chlorination.'
    },
    {
      parameter: 'Nitrate (NO₃⁻)',
      value: q.nitrateMgL,
      unit: 'mg/L',
      whoLimitLabel: '≤ 50 mg/L (WHO/PEPA)',
      compliant: q.nitrateMgL <= 50,
      severity: q.nitrateMgL > 50 ? 'unsafe' : q.nitrateMgL > 35 ? 'aesthetic-warning' : 'ok',
      note:
        q.nitrateMgL > 50
          ? 'Exceeds WHO health guideline (50 mg/L); health risk for infants — RO/ion-exchange required.'
          : 'Within safe groundwater nitrate margin.'
    },
    {
      parameter: 'Fecal / E. Coli Coliforms',
      value: q.fecalColiformCfu100ml,
      unit: 'CFU/100mL',
      whoLimitLabel: '0 CFU/100mL (WHO Zero)',
      compliant: q.fecalColiformCfu100ml <= 0,
      severity: q.fecalColiformCfu100ml > 0 ? 'unsafe' : 'ok',
      note:
        q.fecalColiformCfu100ml > 0
          ? 'Microbiological contamination detected! Direct unchlorinated supply is UNSAFE.'
          : 'Zero fecal coliform detected at borewell head (residual chlorination still advised).'
    }
  ];

  const failedSafetyCount = qualityRows.filter(r => r.severity === 'unsafe').length;
  const warningCount = qualityRows.filter(r => r.severity === 'aesthetic-warning').length;
  const directSupplyViable = failedSafetyCount === 0;

  // Optimized unit processes based on raw quality & phase capacity
  const needsAeration = q.ironMgL > 0.3;
  const needsClarifier = q.turbidityNtu > 5;
  const needsFiltration = q.turbidityNtu > 1 || needsAeration || needsClarifier;
  const needsSoftening = q.hardnessMgL > 250;
  const needsRoBlending = q.tdsMgL > 1000 || q.nitrateMgL > 50;
  const needsDisinfection = true; // Mandatory municipal safety barrier

  const clarifierVolumeM3 = designFlowM3h * 2.5;
  const clarifierAreaM2 = designFlowM3h / 2.0;
  const filterAreaM2 = designFlowM3h / 6.0;
  const softeningBypassPct = needsSoftening
    ? Math.min(85, Math.max(25, Math.round(((q.hardnessMgL - 180) / q.hardnessMgL) * 100)))
    : 0;
  const roSlipPct = needsRoBlending
    ? Math.min(75, Math.max(20, Math.round(Math.max((q.tdsMgL - 700) / q.tdsMgL, (q.nitrateMgL - 35) / q.nitrateMgL) * 100)))
    : 0;
  const alumDoseMgL = needsClarifier ? Math.min(45, Math.round(12 + q.turbidityNtu * 1.4)) : 0;

  const unitProcesses: TreatmentProcessUnit[] = [
    {
      id: 'aeration',
      name: 'Cascade Aeration & Iron Oxidation',
      required: needsAeration,
      statusLabel: needsAeration ? 'Active Process' : 'Bypassed',
      sizingMetric: needsAeration ? `${(designFlowM3h * 0.08).toFixed(1)} m² tray area` : 'Fe ≤ 0.30 mg/L',
      chemicalOrSpec: needsAeration ? 'Multi-tray cascade weir + 15 min detention' : 'Not triggered',
      reason: needsAeration
        ? `Oxidizes dissolved Iron (${q.ironMgL.toFixed(2)} mg/L) to removable ferric floc.`
        : 'Raw iron is already within WHO ≤ 0.30 mg/L limit.'
    },
    {
      id: 'sedimentation',
      name: 'Coagulation & Tube-Settler Sedimentation',
      required: needsClarifier,
      statusLabel: needsClarifier ? 'Active Process' : 'Bypassed',
      sizingMetric: needsClarifier
        ? `${Math.round(clarifierVolumeM3).toLocaleString()} m³ basin (${clarifierAreaM2.toFixed(1)} m²)`
        : 'Turbidity ≤ 5 NTU',
      chemicalOrSpec: needsClarifier
        ? `Alum ~${alumDoseMgL} mg/L (${((dailyM3d * alumDoseMgL) / 1000).toFixed(1)} kg/d)`
        : 'Direct filtration viable',
      reason: needsClarifier
        ? `Raw turbidity (${q.turbidityNtu.toFixed(1)} NTU) requires flocculation settling prior to filters.`
        : 'Low turbidity groundwater skips primary clarifier stage.'
    },
    {
      id: 'filtration',
      name: 'Rapid Gravity Sand Filtration',
      required: needsFiltration,
      statusLabel: needsFiltration ? 'Active Process' : 'Standby Polishing',
      sizingMetric: `${filterAreaM2.toFixed(1)} m² filter bed @ 6 m/h`,
      chemicalOrSpec: '0.8 m silica sand + 0.3 m anthracite dual media',
      reason: needsFiltration
        ? 'Polishes effluent turbidity below 1.0 NTU for hospital & residential distribution.'
        : 'Minimal suspended load; cartridge strainer sufficient.'
    },
    {
      id: 'softening',
      name: 'Split-Stream Hardness Softening (Lime / IX)',
      required: needsSoftening,
      statusLabel: needsSoftening ? `Active (${softeningBypassPct}% Split)` : 'Not Required',
      sizingMetric: needsSoftening
        ? `${((designFlowM3h * softeningBypassPct) / 100).toFixed(1)} m³/h softened stream`
        : 'Hardness ≤ 250 mg/L',
      chemicalOrSpec: needsSoftening
        ? 'Target blended hardness 150–180 mg/L CaCO₃'
        : 'No scaling mitigation needed',
      reason: needsSoftening
        ? `Hardness (${q.hardnessMgL} mg/L CaCO₃) exceeds 250 mg/L aesthetic & heater protection target.`
        : 'Acceptable CaCO₃ hardness for municipal supply.'
    },
    {
      id: 'ro_blending',
      name: 'Membrane RO / Nitrate Reduction Slip-Stream',
      required: needsRoBlending,
      statusLabel: needsRoBlending ? `Active (${roSlipPct}% Slip)` : 'Not Required',
      sizingMetric: needsRoBlending
        ? `${((designFlowM3h * roSlipPct) / 100).toFixed(1)} m³/h permeate`
        : 'TDS & NO₃⁻ Compliant',
      chemicalOrSpec: needsRoBlending ? 'Brackish RO + mineral remineralization blend' : 'Groundwater mineral balance safe',
      reason: needsRoBlending
        ? 'Triggered by elevated TDS (> 1,000 mg/L) or Nitrate (> 50 mg/L).'
        : 'TDS and Nitrate both meet Pak-EPA drinking water standards.'
    },
    {
      id: 'disinfection',
      name: 'Chlorination & Contact Basin',
      required: needsDisinfection,
      statusLabel: 'Mandatory Final Barrier',
      sizingMetric: `${(designFlowM3h * 0.5).toFixed(1)} m³ baffled tank (30+ min)`,
      chemicalOrSpec: 'Gas Cl₂ / NaOCl dosing for 0.2–0.5 mg/L tail residual',
      reason:
        q.fecalColiformCfu100ml > 0
          ? `Eliminates ${q.fecalColiformCfu100ml} CFU/100mL coliforms & protects distribution lines.`
          : 'Maintains protective 0.2–0.5 mg/L free chlorine residual to Phase tail-ends.'
    }
  ];

  const chemicalNotes: string[] = [];
  if (needsClarifier) {
    chemicalNotes.push(`Alum Coagulant: ${((dailyM3d * alumDoseMgL) / 1000).toFixed(1)} kg/day`);
  }
  if (needsSoftening) {
    chemicalNotes.push(
      `Softening Slip Flow: ${((designFlowM3h * softeningBypassPct) / 100).toFixed(1)} m³/h to blend 345 → 180 mg/L`
    );
  }
  if (needsRoBlending) {
    chemicalNotes.push(`RO Slip Flow: ${((designFlowM3h * roSlipPct) / 100).toFixed(1)} m³/h`);
  }
  chemicalNotes.push(`Chlorination Capacity: Sized for ${designFlowM3h.toFixed(1)} m³/h peak flow`);

  const summaryVerdict =
    assumptions.treatmentMode === 'without_treatment'
      ? directSupplyViable
        ? `Direct Tube-Well Supply is Hygienically Viable (${warningCount} aesthetic warnings) — residual chlorination still advised at overhead tanks.`
        : `Direct Supply UNSAFE (${failedSafetyCount} WHO/PEPA safety violations) — immediate treatment & disinfection required before distribution.`
      : `Optimized Treatment Chain Ready: ${unitProcesses.filter(u => u.required).length} active unit processes sized for ${designFlowM3h.toFixed(1)} m³/h.`;

  return {
    mode: assumptions.treatmentMode,
    directSupplyViable,
    failedSafetyCount,
    warningCount,
    summaryVerdict,
    qualityRows,
    unitProcesses,
    chemicalNotes
  };
}

export const DEFAULT_DISINFECTION_CONFIG: DisinfectionConfig = {
  chlorineDoseMgL: 2.2,
  chlorineDemandMgL: 1.1,
  networkDecayMgL: 0.72,
  contactTimeMin: 35,
  bafflingFactor: 0.5,
  waterTempC: 20,
  ph: 7.6,
  targetMinResidualMgL: 0.2,
  targetMaxResidualMgL: 0.5
};

export function calculateDisinfection(
  designFlowM3h: number,
  dailyM3d: number,
  config: DisinfectionConfig
): DisinfectionResults {
  const dose = Math.max(0, config.chlorineDoseMgL || 0);
  const demand = Math.max(0, config.chlorineDemandMgL || 0);
  const decay = Math.max(0, config.networkDecayMgL || 0);
  const contactTime = Math.max(1, config.contactTimeMin || 30);
  const baffling = Math.min(1, Math.max(0.1, config.bafflingFactor || 0.5));
  const ph = Math.min(9.5, Math.max(6.0, config.ph || 7.6));
  const temp = Math.min(35, Math.max(5, config.waterTempC || 20));

  const freeResidualPlantMgL = Math.max(0, dose - demand);
  const tailEndResidualMgL = Math.max(0, freeResidualPlantMgL - decay);
  const effectiveT10Min = contactTime * baffling;
  const actualCtMgMinL = freeResidualPlantMgL * effectiveT10Min;

  // Approximate EPA/WHO CT required for 3-log Giardia / 4-log virus inactivation as a function of pH & temperature
  const baseCtAt20C = 20;
  const phFactor = Math.pow(1.45, ph - 7.5);
  const tempFactor = Math.pow(1.06, 20 - temp);
  const requiredCtMgMinL = Math.max(6, Math.min(80, baseCtAt20C * phFactor * tempFactor));

  const ctCompliant = actualCtMgMinL >= requiredCtMgMinL && freeResidualPlantMgL > 0.2;

  let tailEndStatus: DisinfectionResults['tailEndStatus'] = 'compliant';
  if (tailEndResidualMgL < (config.targetMinResidualMgL || 0.2)) {
    tailEndStatus = 'under-dosed';
  } else if (tailEndResidualMgL > (config.targetMaxResidualMgL || 0.5)) {
    tailEndStatus = 'over-chlorinated';
  }

  const contactBasinVolumeM3 = Math.max(0, designFlowM3h) * (contactTime / 60);
  const chlorineGasKgDay = (Math.max(0, dailyM3d) * dose) / 1000;
  // 12.5% NaOCl contains ~0.125 kg available Cl2 per liter (density ~1.2 -> ~0.15 kg/L active)
  const naocl125LitersDay = chlorineGasKgDay / 0.15;

  return {
    freeResidualPlantMgL,
    tailEndResidualMgL,
    effectiveT10Min,
    actualCtMgMinL,
    requiredCtMgMinL,
    ctCompliant,
    tailEndStatus,
    contactBasinVolumeM3,
    chlorineGasKgDay,
    naocl125LitersDay
  };
}

export const DEFAULT_TARIFF_ASSUMPTIONS: TariffAssumptions = {
  marla5Pct: 28,
  marla10Pct: 36,
  kanal1Pct: 24,
  kanal2HighRisePct: 12,
  marla5MonthlyPkr: 550,
  marla10MonthlyPkr: 900,
  kanal1MonthlyPkr: 1550,
  kanal2HighRiseMonthlyPkr: 2650,
  commercialRatePkrM3: 115,
  hospitalRatePkrM3: 95,
  serviceStationRatePkrM3: 175,
  industrialRatePkrM3: 145,
  collectionEfficiencyPercent: 78,
  opexPkrPerM3: 44,
  estimatorClass: 'domestic_10marla',
  estimatorMonthlyM3: 32
};

export function calculateTariffBilling(
  categories: DemandCategory[],
  lossPercentage: number,
  serviceStationNetFreshM3d: number,
  includeServiceStationsInGrid: boolean,
  assumptions: TariffAssumptions
): TariffResults {
  const DAYS_PER_MONTH = 30;
  const eff = Math.min(100, Math.max(10, assumptions.collectionEfficiencyPercent || 78)) / 100;

  const findCatM3d = (id: string) => {
    const found = categories.find(c => c.id === id);
    if (!found) return 0;
    return ((found.qty || 0) * (found.rate || 0)) / 1000;
  };

  const resCapita = categories.find(c => c.id === 'residential')?.qty || 0;
  const highriseCapita = categories.find(c => c.id === 'highrises')?.qty || 0;
  const resM3d = findCatM3d('residential') + findCatM3d('highrises');

  // Average Hayatabad household size = ~6.4 persons/connection
  const totalDomConnections = Math.round((resCapita + highriseCapita) / 6.4);
  const pctSum = Math.max(
    1,
    assumptions.marla5Pct + assumptions.marla10Pct + assumptions.kanal1Pct + assumptions.kanal2HighRisePct
  );
  const weightedMonthlyDomPkr =
    (assumptions.marla5Pct * assumptions.marla5MonthlyPkr +
      assumptions.marla10Pct * assumptions.marla10MonthlyPkr +
      assumptions.kanal1Pct * assumptions.kanal1MonthlyPkr +
      assumptions.kanal2HighRisePct * assumptions.kanal2HighRiseMonthlyPkr) /
    pctSum;

  const domVolM3Month = resM3d * DAYS_PER_MONTH;
  const domBilledPkr = totalDomConnections * weightedMonthlyDomPkr;

  const commercialM3d =
    findCatM3d('commercial') + findCatM3d('offices') + findCatM3d('education') + findCatM3d('mosques');
  const commercialVolMonth = commercialM3d * DAYS_PER_MONTH;
  const commercialBilledPkr = commercialVolMonth * assumptions.commercialRatePkrM3;

  const hospitalM3d = findCatM3d('hospitals');
  const hospitalVolMonth = hospitalM3d * DAYS_PER_MONTH;
  const hospitalBilledPkr = hospitalVolMonth * assumptions.hospitalRatePkrM3;

  const stationM3d = includeServiceStationsInGrid ? serviceStationNetFreshM3d : 0;
  const stationVolMonth = stationM3d * DAYS_PER_MONTH;
  const stationBilledPkr = stationVolMonth * assumptions.serviceStationRatePkrM3;

  const industrialM3d = findCatM3d('industrial') + findCatM3d('parks');
  const industrialVolMonth = industrialM3d * DAYS_PER_MONTH;
  const industrialBilledPkr = industrialVolMonth * assumptions.industrialRatePkrM3;

  const makeRow = (label: string, volMonth: number, billed: number) => ({
    label,
    volumeM3Month: volMonth,
    billedPkrMonth: billed,
    collectedPkrMonth: billed * eff,
    effectiveRatePkrM3: volMonth > 0 ? billed / volMonth : 0
  });

  const breakdownRows = [
    makeRow(
      `Domestic Plots & Apartments (~${totalDomConnections.toLocaleString()} conn.)`,
      domVolM3Month,
      domBilledPkr
    ),
    makeRow('Commercial Markaz, Offices & Campuses', commercialVolMonth, commercialBilledPkr),
    makeRow('Healthcare Cluster (HMC, NWGH, RMI, IKD)', hospitalVolMonth, hospitalBilledPkr),
    makeRow('Vehicle Service Stations (Net Fresh)', stationVolMonth, stationBilledPkr),
    makeRow('Hayatabad Industrial Estate (HIE) & Parks', industrialVolMonth, industrialBilledPkr)
  ];

  const monthlyBilledPkr = breakdownRows.reduce((acc, r) => acc + r.billedPkrMonth, 0);
  const monthlyCollectedPkr = monthlyBilledPkr * eff;
  const annualCollectedMillionPkr = (monthlyCollectedPkr * 12) / 1_000_000;

  const netCustomerDailyM3 = resM3d + commercialM3d + hospitalM3d + stationM3d + industrialM3d;
  const grossSuppliedDailyM3 = netCustomerDailyM3 * (1 + Math.max(0, lossPercentage) / 100);
  const monthlySupplyCostPkr = grossSuppliedDailyM3 * DAYS_PER_MONTH * Math.max(1, assumptions.opexPkrPerM3);
  const costRecoveryPercent =
    monthlySupplyCostPkr > 0 ? (monthlyCollectedPkr / monthlySupplyCostPkr) * 100 : 100;
  const netMonthlyBalancePkr = monthlyCollectedPkr - monthlySupplyCostPkr;

  // Individual Consumer Bill Estimator (PDA plot flat + volumetric surcharge above 25 m3/mo or pure metered for non-dom)
  const consM3 = Math.max(0, assumptions.estimatorMonthlyM3 || 0);
  let estimatedConsumerBillPkr = 0;
  let estimatedConsumerBreakdown = '';
  const excessDomM3 = Math.max(0, consM3 - 30);

  switch (assumptions.estimatorClass) {
    case 'domestic_5marla':
      estimatedConsumerBillPkr = assumptions.marla5MonthlyPkr + excessDomM3 * 25;
      estimatedConsumerBreakdown = `Base 5-Marla Tariff PKR ${assumptions.marla5MonthlyPkr} + ${excessDomM3} m³ tier (>30 m³ @ PKR 25/m³)`;
      break;
    case 'domestic_10marla':
      estimatedConsumerBillPkr = assumptions.marla10MonthlyPkr + excessDomM3 * 30;
      estimatedConsumerBreakdown = `Base 10-Marla Tariff PKR ${assumptions.marla10MonthlyPkr} + ${excessDomM3} m³ tier (>30 m³ @ PKR 30/m³)`;
      break;
    case 'domestic_1kanal':
      estimatedConsumerBillPkr = assumptions.kanal1MonthlyPkr + excessDomM3 * 38;
      estimatedConsumerBreakdown = `Base 1-Kanal Tariff PKR ${assumptions.kanal1MonthlyPkr} + ${excessDomM3} m³ tier (>30 m³ @ PKR 38/m³)`;
      break;
    case 'domestic_2kanal':
      estimatedConsumerBillPkr = assumptions.kanal2HighRiseMonthlyPkr + excessDomM3 * 45;
      estimatedConsumerBreakdown = `Base 2-Kanal+ Tariff PKR ${assumptions.kanal2HighRiseMonthlyPkr} + ${excessDomM3} m³ tier (>30 m³ @ PKR 45/m³)`;
      break;
    case 'commercial':
      estimatedConsumerBillPkr = 1800 + consM3 * assumptions.commercialRatePkrM3;
      estimatedConsumerBreakdown = `PKR 1,800 fixed meter charge + ${consM3} m³ × PKR ${assumptions.commercialRatePkrM3}/m³`;
      break;
    case 'hospital':
      estimatedConsumerBillPkr = 12000 + consM3 * assumptions.hospitalRatePkrM3;
      estimatedConsumerBreakdown = `PKR 12,000 institutional meter charge + ${consM3} m³ × PKR ${assumptions.hospitalRatePkrM3}/m³`;
      break;
    case 'service_station':
      estimatedConsumerBillPkr = 4500 + consM3 * assumptions.serviceStationRatePkrM3;
      estimatedConsumerBreakdown = `PKR 4,500 commercial wash charge + ${consM3} m³ × PKR ${assumptions.serviceStationRatePkrM3}/m³`;
      break;
    case 'industrial':
      estimatedConsumerBillPkr = 15000 + consM3 * assumptions.industrialRatePkrM3;
      estimatedConsumerBreakdown = `PKR 15,000 HIE bulk meter charge + ${consM3} m³ × PKR ${assumptions.industrialRatePkrM3}/m³`;
      break;
  }

  return {
    monthlyBilledPkr,
    monthlyCollectedPkr,
    annualCollectedMillionPkr,
    monthlySupplyCostPkr,
    costRecoveryPercent,
    netMonthlyBalancePkr,
    estimatedConsumerBillPkr,
    estimatedConsumerBreakdown,
    breakdownRows
  };
}

export const DEFAULT_GROUNDWATER_ASSUMPTIONS: GroundwaterAssumptions = {
  currentWaterTableDepthM: 74,
  historicalDeclineRateMYear: 1.45,
  naturalRechargeM3d: 34500,
  pumpCutoffDepthM: 125,
  artificialRechargeBoostPercent: 10
};

export function calculateGroundwaterDepletion(
  assumptions: GroundwaterAssumptions,
  currentExtractionM3d: number,
  populationResults: PopulationForecastResults
): GroundwaterResults {
  const depthNow = Math.max(5, assumptions.currentWaterTableDepthM || 74);
  const cutoffDepth = Math.max(depthNow + 5, assumptions.pumpCutoffDepthM || 125);
  const baseDecline = Math.max(0, assumptions.historicalDeclineRateMYear || 1.45);
  const natRecharge = Math.max(100, assumptions.naturalRechargeM3d || 34500);
  const boostFrac = Math.min(80, Math.max(0, assumptions.artificialRechargeBoostPercent || 0)) / 100;
  const safeSustainableYieldM3d = natRecharge * (1 + boostFrac);

  const extraction = Math.max(0, currentExtractionM3d);
  const overdraftM3d = extraction - safeSustainableYieldM3d;
  const overdraftRatio = safeSustainableYieldM3d > 0 ? extraction / safeSustainableYieldM3d : 1;

  // Dynamic decline scales proportionally with overdraft intensity above safe yield
  const projectedAnnualDeclineMYear =
    overdraftM3d <= 0
      ? Math.max(0, baseDecline * 0.15)
      : baseDecline * Math.max(0.6, Math.min(2.8, overdraftRatio));

  const baseYear = populationResults.baseYear;
  const targetYear = populationResults.targetYear;
  const basePop = Math.max(1, populationResults.basePopulation);
  const rawTimeline = populationResults.selectedResult.timeline || [
    { year: baseYear, population: basePop },
    { year: targetYear, population: populationResults.selectedResult.forecastedPopulation }
  ];

  // Ensure timeline starts at baseYear
  const futurePoints = rawTimeline.filter(pt => pt.year >= baseYear);
  const points = futurePoints.length > 0 ? futurePoints : [{ year: baseYear, population: basePop }];

  let runningDepth = depthNow;
  let runningSafeDepth = depthNow;
  const timeline = points.map((pt, idx) => {
    const prevYear = idx === 0 ? pt.year : points[idx - 1].year;
    const dt = Math.max(0, pt.year - prevYear);
    const popRatio = pt.population / basePop;
    const estExtractionM3d = extraction * popRatio;
    const localOverdraft = Math.max(0, estExtractionM3d - safeSustainableYieldM3d);
    const localRatio = safeSustainableYieldM3d > 0 ? estExtractionM3d / safeSustainableYieldM3d : 1;
    const stepDeclineRate =
      localOverdraft <= 0
        ? baseDecline * 0.12
        : baseDecline * Math.max(0.65, Math.min(3.2, localRatio));

    if (idx > 0) {
      runningDepth += stepDeclineRate * dt;
      runningSafeDepth += baseDecline * 0.2 * dt; // Stabilized recharge curve
    }

    return {
      year: pt.year,
      projectedDepthM: Number(runningDepth.toFixed(1)),
      safeDepthM: Number(runningSafeDepth.toFixed(1)),
      extractionM3d: Math.round(estExtractionM3d),
      safeYieldM3d: Math.round(safeSustainableYieldM3d),
      population: Math.round(pt.population)
    };
  });

  const targetYearDepthM = timeline[timeline.length - 1]?.projectedDepthM ?? depthNow;
  const remainingHeadroomM = cutoffDepth - depthNow;
  const yearsUntilCutoff =
    projectedAnnualDeclineMYear > 0.05
      ? Number((remainingHeadroomM / projectedAnnualDeclineMYear).toFixed(1))
      : null;

  let sustainabilityStatus: GroundwaterResults['sustainabilityStatus'] = 'sustainable';
  if (overdraftRatio > 1.25 || projectedAnnualDeclineMYear >= 1.5) {
    sustainabilityStatus = 'critical-mining';
  } else if (overdraftRatio > 0.95 || projectedAnnualDeclineMYear >= 0.7) {
    sustainabilityStatus = 'stressed';
  }

  return {
    currentExtractionM3d: extraction,
    safeSustainableYieldM3d,
    overdraftM3d,
    overdraftRatio,
    projectedAnnualDeclineMYear,
    targetYearDepthM,
    yearsUntilCutoff,
    sustainabilityStatus,
    timeline
  };
}


