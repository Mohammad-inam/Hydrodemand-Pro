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
  MethodForecastResult
} from '../types/engineering';

export const DEFAULT_CATEGORIES: DemandCategory[] = [
  { id: 'residential', name: 'Residential (Urban, Full Plumbing)', unit: 'CAPITA', defaultRate: 225, qty: 5000, rate: 1200, icon: 'Home', color: '#0284c7' },
  { id: 'highrises', name: 'High Rises', unit: 'CAPITA', defaultRate: 200, qty: 5200, rate: 1000, icon: 'Building2', color: '#0369a1' },
  { id: 'offices', name: 'Offices & Commercial Staff', unit: 'STAFF', defaultRate: 67.5, qty: 1200, rate: 100, icon: 'Briefcase', color: '#64748b' },
  { id: 'commercial', name: 'Commercial Facilities', unit: 'PERSONS', defaultRate: 150, qty: 902.5, rate: 150, icon: 'Store', color: '#0d9488' },
  { id: 'education', name: 'Educational Institutions', unit: 'PUPILS', defaultRate: 100, qty: 1600, rate: 100, icon: 'GraduationCap', color: '#0ea5e9' },
  { id: 'hospitals', name: 'Hospitals & Healthcare', unit: 'BEDS', defaultRate: 250, qty: 890, rate: 250, icon: 'Building', color: '#38bdf8' },
  { id: 'mosques', name: 'Mosques & Religious Places', unit: 'PERSONS', defaultRate: 50, qty: 30000, rate: 50, icon: 'Landmark', color: '#0f766e' },
  { id: 'parks', name: 'Parks & Public Gardens', unit: 'HA', defaultRate: 230, qty: 1, rate: 230, icon: 'Trees', color: '#6366f1' },
  { id: 'industrial', name: 'Industrial Zones', unit: 'HA', defaultRate: 300, qty: 1000, rate: 300, icon: 'Factory', color: '#14b8a6' }
];

export const PRESET_STANDARDS: PresetStandard[] = [
  {
    id: 'kp_urban',
    name: 'KP Urban Standard 2026',
    description: 'Khyber Pakhtunkhwa Urban & Metropolitan master plan baseline standard',
    authority: 'Government of KP / Peshawar Development Authority',
    rates: {
      residential: 1200,
      highrises: 1000,
      offices: 100,
      commercial: 150,
      education: 100,
      hospitals: 250,
      mosques: 50,
      parks: 230,
      industrial: 300
    }
  },
  {
    id: 'who_standard',
    name: 'WHO International Minimum Standard',
    description: 'World Health Organization humanitarian & basic urban benchmark',
    authority: 'WHO / UNICEF Joint Monitoring Programme',
    rates: {
      residential: 150,
      highrises: 150,
      offices: 45,
      commercial: 50,
      education: 45,
      hospitals: 200,
      mosques: 25,
      parks: 100,
      industrial: 150
    }
  },
  {
    id: 'asce_awwa',
    name: 'ASCE / AWWA High Demand Benchmark',
    description: 'American Water Works Association standard suburban municipal distribution',
    authority: 'AWWA M32 Manual of Water Supply Practices',
    rates: {
      residential: 350,
      highrises: 300,
      offices: 80,
      commercial: 180,
      education: 120,
      hospitals: 380,
      mosques: 40,
      parks: 350,
      industrial: 450
    }
  }
];

export const STANDARD_PIPE_DIAMETERS = [
  50, 75, 90, 110, 160, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000
];

export const PIPE_MATERIAL_C_VALUES = [
  { name: 'PVC / HDPE (New Smooth)', c: 150 },
  { name: 'Ductile Iron (Cement Mortar Lined)', c: 130 },
  { name: 'Steel (Welded & Smooth)', c: 120 },
  { name: 'Cast Iron (Old / Moderate Age)', c: 100 },
  { name: 'Concrete Pipe', c: 110 }
];

// Calculation Functions
export function calculateDemandTotals(categories: DemandCategory[], lossPercent: number) {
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

  const lossLiters = baseLiters * (lossPercent / 100);
  const totalDailyLiters = baseLiters + lossLiters;
  const totalDailyM3 = totalDailyLiters / 1000;
  const totalDailyMGD = totalDailyM3 * 0.000264172; // US MGD

  return {
    categories: detailedCategories,
    baseLiters,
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
    id: 'pakistan_un_consensus',
    name: 'Pakistan Consensus (UN / World Bank)',
    subtitle: '1980–2026 series (259.30M in 2026) · Target 2050',
    source: 'UN / World Bank / Worldometer Consensus Series',
    assumptions: {
      presetId: 'pakistan_un_consensus',
      cityName: 'Pakistan (UN / World Bank Consensus)',
      cityProfile: 'young_fast',
      censusRecords: [
        { id: 'pk_un_1980', year: 1980, population: 80620000 },
        { id: 'pk_un_1985', year: 1985, population: 97120000 },
        { id: 'pk_un_1990', year: 1990, population: 115410000 },
        { id: 'pk_un_1995', year: 1995, population: 133120000 },
        { id: 'pk_un_2000', year: 2000, population: 154370000 },
        { id: 'pk_un_2005', year: 2005, population: 174370000 },
        { id: 'pk_un_2010', year: 2010, population: 199240000 },
        { id: 'pk_un_2015', year: 2015, population: 217290000 },
        { id: 'pk_un_2020', year: 2020, population: 235000000 },
        { id: 'pk_un_2025', year: 2025, population: 255220000 },
        { id: 'pk_un_2026', year: 2026, population: 259300000 }
      ],
      targetYear: 2050,
      intermediateYear: 2035,
      selectedMethod: 'geometric',
      geometricBasis: 'cagr',
      manualAnnualRatePercent: 2.55,
      exponentialKg: 0.0255,
      saturationPopulation: 480000000,
      perCapitaDemandLpcd: 200,
      applyWcGrowth: false,
      wcGrowthRatioPercent: 10,
      fireDurationHours: 10,
      normalizeUnevenYears: true
    }
  },
  {
    id: 'pakistan_macrotrends',
    name: 'Pakistan Consensus (Macrotrends + UN)',
    subtitle: '1980–2026 Macrotrends 2010–2020 + WB/UN 2025–2026',
    source: 'Macrotrends (1980–2020) & World Bank / UN (2025–2026)',
    assumptions: {
      presetId: 'pakistan_macrotrends',
      cityName: 'Pakistan (Macrotrends / UN Consensus)',
      cityProfile: 'young_fast',
      censusRecords: [
        { id: 'pk_mt_1980', year: 1980, population: 80620000 },
        { id: 'pk_mt_1985', year: 1985, population: 97120000 },
        { id: 'pk_mt_1990', year: 1990, population: 115410000 },
        { id: 'pk_mt_1995', year: 1995, population: 133120000 },
        { id: 'pk_mt_2000', year: 2000, population: 154370000 },
        { id: 'pk_mt_2005', year: 2005, population: 174370000 },
        { id: 'pk_mt_2010', year: 2010, population: 194450000 },
        { id: 'pk_mt_2015', year: 2015, population: 210970000 },
        { id: 'pk_mt_2020', year: 2020, population: 227200000 },
        { id: 'pk_mt_2025', year: 2025, population: 255220000 },
        { id: 'pk_mt_2026', year: 2026, population: 259300000 }
      ],
      targetYear: 2050,
      intermediateYear: 2035,
      selectedMethod: 'geometric',
      geometricBasis: 'cagr',
      manualAnnualRatePercent: 2.55,
      exponentialKg: 0.0255,
      saturationPopulation: 480000000,
      perCapitaDemandLpcd: 200,
      applyWcGrowth: false,
      wcGrowthRatioPercent: 10,
      fireDurationHours: 10,
      normalizeUnevenYears: true
    }
  },
  {
    id: 'pakistan_pbs_census',
    name: 'Pakistan PBS Census (1951–2023)',
    subtitle: 'Official uneven census intervals · Auto per-year normalization',
    source: 'Pakistan Bureau of Statistics (PBS 7th Census 2023)',
    assumptions: {
      presetId: 'pakistan_pbs_census',
      cityName: 'Pakistan Official Census',
      cityProfile: 'young_fast',
      censusRecords: [
        { id: 'pk1', year: 1951, population: 33740000 },
        { id: 'pk2', year: 1961, population: 42880000 },
        { id: 'pk3', year: 1972, population: 65310000 },
        { id: 'pk4', year: 1981, population: 84250000 },
        { id: 'pk5', year: 1998, population: 132350000 },
        { id: 'pk6', year: 2017, population: 207680000 },
        { id: 'pk7', year: 2023, population: 241490000 }
      ],
      targetYear: 2050,
      intermediateYear: 2035,
      selectedMethod: 'geometric',
      geometricBasis: 'cagr',
      manualAnnualRatePercent: 2.55,
      exponentialKg: 0.0255,
      saturationPopulation: 480000000,
      perCapitaDemandLpcd: 180,
      applyWcGrowth: false,
      wcGrowthRatioPercent: 10,
      fireDurationHours: 10,
      normalizeUnevenYears: true
    }
  },
  {
    id: 'peshawar_district',
    name: 'Peshawar District (PBS Trend)',
    subtitle: 'Fast-growing KP urban hub (1951–2023)',
    source: 'Pakistan Bureau of Statistics Census Series',
    assumptions: {
      presetId: 'peshawar_district',
      cityName: 'Peshawar District',
      cityProfile: 'young_fast',
      censusRecords: [
        { id: 'ps1', year: 1951, population: 391000 },
        { id: 'ps2', year: 1961, population: 523000 },
        { id: 'ps3', year: 1972, population: 807000 },
        { id: 'ps4', year: 1981, population: 1113000 },
        { id: 'ps5', year: 1998, population: 2027000 },
        { id: 'ps6', year: 2017, population: 4332000 },
        { id: 'ps7', year: 2023, population: 4759000 }
      ],
      targetYear: 2050,
      intermediateYear: 2035,
      selectedMethod: 'incremental',
      geometricBasis: 'cagr',
      manualAnnualRatePercent: 3.67,
      exponentialKg: 0.036,
      saturationPopulation: 12000000,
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
      bestFor: 'Old, stable, well-settled cities with constant numerical additions (lowest bound)'
    },
    geometric: {
      label: 'Geometric Increase Method',
      shortLabel: 'Geometric',
      formula: 'Pₙ = P₀ · (1 + r)ⁿ',
      substitutedFormula: `${Math.round(basePopulation).toLocaleString()} × (1 + ${(effectiveGeometricPeriodRate * 100).toFixed(2)}%)^${horizonPeriods.toFixed(useAnnualBasis ? 0 : 1)}`,
      bestFor: 'Young, fast-expanding towns & most Pakistani cities (highest compound bound)'
    },
    incremental: {
      label: 'Incremental Increase Method',
      shortLabel: 'Incremental',
      formula: 'Pₙ = P₀ + n·x̄ + ½n(n+1)·ȳ',
      substitutedFormula: `${Math.round(basePopulation).toLocaleString()} + ${horizonPeriods.toFixed(useAnnualBasis ? 0 : 1)}(${Math.round(avgIncreaseX).toLocaleString()}) + ½n(n+1)(${Math.round(avgIncrementalY).toLocaleString()})`,
      bestFor: 'Average, medium-sized cities with accelerating/variable growth (middle estimate)'
    },
    decreasing: {
      label: 'Decreasing Rate of Growth',
      shortLabel: 'Decreasing Rate',
      formula: 'Pₖ = Pₖ₋₁ · (1 + rₗₐₛₜ − k·d̄)',
      substitutedFormula: `r₀ = ${(lastObservedPeriodRate * 100).toFixed(2)}%, avg drop d̄ = ${(Math.max(0, avgRateDecreaseD) * 100).toFixed(2)}%/${periodUnit === 'years' ? 'yr' : 'dec'}`,
      bestFor: 'Maturing cities nearing saturation where fertility & percentage rate taper off'
    },
    logistic: {
      label: 'Logistic Curve (S-Curve)',
      shortLabel: 'Logistic',
      formula: 'P(t) = Pₛ / (1 + m · e^(−k·t))',
      substitutedFormula: `Pₛ = ${Math.round(logisticPs).toLocaleString()}, m = ${logisticM.toFixed(2)}, k = ${logisticK.toFixed(4)}/yr`,
      bestFor: 'Long-term large metros (Karachi, Lahore) constrained by land & density saturation'
    },
    exponential: {
      label: 'Continuous Exponential Growth',
      shortLabel: 'Exponential',
      formula: 'P_f = P₀ · e^(K_g · Δt)',
      substitutedFormula: `${Math.round(basePopulation).toLocaleString()} × e^(${(assumptions.exponentialKg || 0.036).toFixed(3)} × ${horizonYears})`,
      bestFor: 'Continuous-time compounding models and coincident fire-flow design checks'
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
  let recommendedMethod: PopulationMethodId = 'geometric';
  let recommendationReason =
    'Young, expanding town profile: compound geometric growth captures rural-urban migration and steady growth rates.';

  if (assumptions.cityProfile === 'old_stable') {
    recommendedMethod = 'arithmetic';
    recommendationReason =
      'Old, well-settled city profile: arithmetic increase reflects steady numerical additions near core stability.';
  } else if (assumptions.cityProfile === 'medium') {
    recommendedMethod = 'incremental';
    recommendationReason =
      'Medium-sized city profile: incremental increase balances arithmetic and geometric bounds cleanly.';
  } else if (assumptions.cityProfile === 'metro_saturated') {
    recommendedMethod = 'logistic';
    recommendationReason =
      'Large metro with land/density constraints: logistic S-curve prevents unrealistic runaway compounding.';
  } else if (horizonYears >= 25) {
    recommendedMethod = 'incremental';
    recommendationReason =
      'For 25–30 year horizons in Pakistan, cross-check Geometric with Incremental or Decreasing Rate to avoid over-design.';
  }

  const selectedResult = methods[assumptions.selectedMethod] || methods.geometric;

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
